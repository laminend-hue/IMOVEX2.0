import React from 'react';
import { X, ShieldCheck, FileText, Lock } from 'lucide-react';

interface LegalModalProps {
  type: 'mentions' | 'cgu' | 'confidentialite' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-black rounded-2xl shadow-xl border border-slate-200 dark:border-neutral-800 overflow-hidden my-8 max-h-[85vh] flex flex-col transition-colors">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">
              {type === 'mentions' && 'Mentions Légales — imovex'}
              {type === 'cgu' && 'Conditions Générales d\'Utilisation (CGU)'}
              {type === 'confidentialite' && 'Politique de Confidentialité (Loi CDP Sénégal)'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
          {type === 'mentions' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">1. Éditeur de la plateforme</h3>
              <p>
                Le site <strong>imovex</strong> est une plateforme de mise en relation immobilière opérant au Sénégal (Dakar).
                Contact administratif et modération : <code>laminend2462@gmail.com</code> / <code>lmsite.creator@gmail.com</code>.
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">2. Hébergement &amp; Infrastructure</h3>
              <p>
                L'application est déployée sur une infrastructure de serveurs cloud sécurisés haute disponibilité. Les données sont protégées par des règles d'accès strictes (RLS), le stockage multimédia est chiffré au repos et en transit, et les échanges sont sécurisés conformément aux exigences de la législation sénégalaise relative aux données à caractère personnel (CDP).
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">3. Propriété Intellectuelle</h3>
              <p>
                Les marques, logos et interfaces graphiques sont la propriété exclusive d'imovex. Les photographies et descriptifs d'annonces sont publiés sous la responsabilité des agences partenaires agréées.
              </p>
            </>
          )}

          {type === 'cgu' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">1. Objet du service</h3>
              <p>
                imovex permet aux locataires de rechercher des logements à Dakar et de transmettre des demandes de visite sans intermédiaire public visible. Les agences partenaires vérifiées disposent d'un espace dédié pour gérer uniquement leurs propres annonces.
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">2. Confidentialité des agences et des clients</h3>
              <p>
                Afin de garantir un suivi rigoureux et d'éviter le démarchage intempestif, aucune coordonnée téléphonique ou email d'agence ni de client n'est divulguée au public. Chaque demande est enregistrée et gérée de manière confidentielle par la plateforme imovex.
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">3. Règle anti-annonces périmées</h3>
              <p>
                Toute annonce dont la disponibilité n'est pas confirmée au terme d'un délai de 14 jours fait l'objet d'un rappel automatique à l'agence. En l'absence de confirmation sous 7 jours supplémentaires, elle est automatiquement masquée des résultats publics.
              </p>
            </>
          )}

          {type === 'confidentialite' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">1. Cadre Légal (Loi sénégalaise n° 2008-12)</h3>
              <p>
                Conformément à la Loi n° 2008-12 du 25 janvier 2008 portant sur la protection des données à caractère personnel au Sénégal, régie par la Commission de Protection des Données Personnelles (CDP), <strong>imovex</strong> s'engage à préserver la sécurité, l'intégrité et la stricte confidentialité des informations personnelles collectées.
              </p>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">2. Données collectées lors de la connexion client et des demandes</h3>
              <p>
                Lorsqu'un utilisateur se connecte à son espace client (« Mon Compte ») ou envoie une demande de visite sur le site, les informations suivantes sont collectées et enregistrées dans notre base de données sécurisée :
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Nom et prénom</strong> du client ;</li>
                <li><strong>Numéro de téléphone</strong> (joignable par appel ou WhatsApp) ;</li>
                <li><strong>Adresse email</strong> personnelle ou professionnelle ;</li>
                <li>Date de visite souhaitée, message éventuel et horodatage de connexion.</li>
              </ul>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">3. Accès strictement réservé à l'Administrateur &amp; Conservation</h3>
              <p>
                Les coordonnées des clients connectés (nom, prénom, numéro de téléphone et adresse email) sont enregistrées dans une table dédiée et protégée par contrôle d'accès serveur (RLS). <strong>Seul l'administrateur habilité d'imovex peut consulter la liste des clients connectés et leurs adresses email</strong> afin d'assurer le suivi des demandes de location, l'accompagnement des locataires et la sécurité du service. Aucune adresse email ni coordonnée client n'est affichée publiquement, partagée aux autres visiteurs ou revendue à des tiers.
              </p>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-4">4. Vos droits (Accès, Rectification, Suppression)</h3>
              <p>
                Conformément à la Loi CDP n° 2008-12, vous bénéficiez à tout moment d'un droit d'accès, de rectification et de suppression définitive de vos données personnelles sur simple demande adressée à <code>laminend2462@gmail.com</code> ou <code>lmsite.creator@gmail.com</code>.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-neutral-900/80 border-t border-slate-100 dark:border-neutral-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
