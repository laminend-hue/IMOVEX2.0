import React, { useState, useEffect } from 'react';
import {
  Check, CheckCircle2, Copy, CreditCard, Link2, Phone, Send, Smartphone, X, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase.ts';

export const WAVE_RECIPIENT_PHONE = '773445300';
export const WAVE_RECIPIENT_DISPLAY = '+221 77 344 53 00';
export const WAVE_PARTNER_AMOUNT_FCFA = 20000;

export function getWavePaymentLink(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/espace-agence?paiement=wave`;
  }
  return 'https://imovex-2-0.vercel.app/espace-agence?paiement=wave';
}

interface WavePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAgencyIdentifier?: string;
  defaultSenderPhone?: string;
}

export const WavePaymentModal: React.FC<WavePaymentModalProps> = ({
  isOpen,
  onClose,
  defaultAgencyIdentifier = '',
  defaultSenderPhone = '',
}) => {
  const [agencyIdentifier, setAgencyIdentifier] = useState(defaultAgencyIdentifier);
  const [senderPhone, setSenderPhone] = useState(defaultSenderPhone || '+221 ');
  const [waveTxId, setWaveTxId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptRef, setReceiptRef] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'phone' | 'amount' | 'link' | null>(null);

  useEffect(() => {
    if (defaultAgencyIdentifier) setAgencyIdentifier(defaultAgencyIdentifier);
  }, [defaultAgencyIdentifier]);

  useEffect(() => {
    if (defaultSenderPhone) setSenderPhone(defaultSenderPhone);
  }, [defaultSenderPhone]);

  if (!isOpen) return null;

  const paymentLink = getWavePaymentLink();

  const copyValue = (text: string, field: 'phone' | 'amount' | 'link') => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc('submit_partner_wave_payment', {
        p_agency_identifier: agencyIdentifier.trim(),
        p_sender_phone: senderPhone.trim(),
        p_wave_transaction_id: waveTxId.trim(),
        p_amount_fcfa: WAVE_PARTNER_AMOUNT_FCFA,
      });

      if (rpcErr || !data?.success) {
        setError(data?.error || rpcErr?.message || 'Impossible d’enregistrer le paiement Wave.');
        return;
      }

      setReceiptRef(String(data.reference || 'IMOVEX-WAVE'));
      setWaveTxId('');
    } catch {
      setError('Erreur réseau lors de la soumission du paiement Wave.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl border border-sky-200 dark:border-sky-900/60 overflow-hidden my-4 max-h-[92vh] overflow-y-auto">
        {/* En-tête Wave */}
        <div className="bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 p-5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
                Paiement Partenaire Express
              </div>
              <h3 className="text-lg font-black tracking-tight">
                Payer avec Wave — 20 000 FCFA
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Instructions + Numéro Wave */}
          <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 p-4 space-y-3">
            <div className="text-xs font-bold text-sky-950 dark:text-sky-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>Étape 1 — Envoyez 20 000 FCFA sur Wave</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-800/50 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Numéro Wave</div>
                  <div className="text-sm font-black font-mono text-slate-900 dark:text-white">
                    {WAVE_RECIPIENT_DISPLAY}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(WAVE_RECIPIENT_PHONE, 'phone')}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 text-[11px] font-bold hover:bg-sky-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'phone' ? 'Copié' : 'Copier'}</span>
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-800/50 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Montant Partenaire</div>
                  <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                    20 000 FCFA
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(String(WAVE_PARTNER_AMOUNT_FCFA), 'amount')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold hover:bg-emerald-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'amount' ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => copyValue(paymentLink, 'link')}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
              >
                {copiedField === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedField === 'link' ? 'Lien de paiement copié !' : 'Copier le lien direct de paiement Wave'}</span>
              </button>
              <a
                href={`tel:${WAVE_RECIPIENT_PHONE}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600"
              >
                <Phone className="w-3 h-3" />
                <span>Appeler {WAVE_RECIPIENT_PHONE}</span>
              </a>
            </div>
          </div>

          {receiptRef ? (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h4 className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                Paiement Wave enregistré pour validation !
              </h4>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                Référence : <strong className="font-mono">{receiptRef}</strong><br />
                L’administrateur IMOVEX vérifie votre transfert Wave de <strong>20 000 FCFA</strong> et active votre espace agence immédiatement.
              </p>
              <button
                type="button"
                onClick={() => { setReceiptRef(null); onClose(); }}
                className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Terminer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Étape 2 — Confirmez votre transfert Wave pour activation rapide
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nom ou Email de votre agence *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex : Dakar Immo Prestige ou contact@agence.sn"
                  value={agencyIdentifier}
                  onChange={(e) => setAgencyIdentifier(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Votre numéro Wave expéditeur *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+221 77 ..."
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ID / Référence transaction Wave *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex : T4X9K2P8"
                    value={waveTxId}
                    onChange={(e) => setWaveTxId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Enregistrement en cours…' : 'Confirmer mon paiement Wave (20 000 FCFA)'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
