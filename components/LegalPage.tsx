import React, { useEffect, useRef } from 'react';

export type LegalView = 'privacy' | 'legal';

interface LegalPageProps {
  page: LegalView;
  connected: boolean;
  onNavigate: (view: LegalView | 'contact' | 'profile') => void;
}

const UPDATED = '1er décembre 2026';

const linkCls = 'underline underline-offset-[3px] decoration-1 text-ink dark:text-slate-100';
const External: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>{children}</a>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="flex flex-col gap-3 text-slate-600 dark:text-slate-400">
    <h2 className="m-0 font-display font-bold text-[21px] text-ink dark:text-slate-100">{title}</h2>
    {children}
  </section>
);

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="m-0">{children}</p>;
const List: React.FC<{ children: React.ReactNode }> = ({ children }) => <ul className="m-0 pl-5 list-disc flex flex-col gap-1.5">{children}</ul>;

const DATA: { what: string; why: string; basis: string; kept: string }[] = [
  { what: 'E-mail, mot de passe (haché), dates de connexion', why: 'Créer et sécuriser votre compte', basis: 'Contrat', kept: "Jusqu'à la suppression du compte" },
  { what: 'Nom affiché (visible de tous)', why: "Signer vos commentaires et être invité dans un groupe", basis: 'Contrat', kept: "Jusqu'à la suppression du compte" },
  { what: 'Chansons, notes, tags', why: 'Enregistrer et partager vos fiches', basis: 'Contrat', kept: 'Privées : jusqu’à la suppression du compte. Publiques ou partagées : conservées ensuite, sans votre nom' },
  { what: 'Setlists', why: 'Préparer vos concerts', basis: 'Contrat', kept: 'Personnelles : jusqu’à la suppression du compte. De groupe : transmises au responsable du groupe' },
  { what: 'Groupes, rôles, invitations', why: 'Jouer et partager à plusieurs', basis: 'Contrat', kept: "Appartenances et invitations : jusqu'à la suppression du compte" },
  { what: 'Favoris et commentaires', why: 'Retrouver et annoter des chansons', basis: 'Contrat', kept: "Jusqu'à la suppression du compte" },
  { what: 'E-mail et message du formulaire de contact', why: 'Vous répondre', basis: 'Intérêt légitime', kept: '12 mois au plus' },
  { what: 'Adresse IP et journaux techniques', why: 'Faire fonctionner et protéger le service, limiter le spam', basis: 'Intérêt légitime', kept: 'Durée fixée par chaque hébergeur ; pour le formulaire de contact, une empreinte sert au comptage sur 24 heures' }
];

const Privacy: React.FC<LegalPageProps> = ({ connected, onNavigate }) => {
  const contact = <button type="button" onClick={() => onNavigate('contact')} className={linkCls}>formulaire de contact</button>;
  return (
    <>
      <Section title="Qui est responsable de vos données">
        <P>Gautier Baleda, éditeur d'Unison. Pour toute question ou demande, écrivez via le {contact}.</P>
      </Section>

      <Section title="Quelles données, pourquoi, combien de temps">
        <div className="overflow-x-auto border-t-[1.5px] border-ink dark:border-slate-300" tabIndex={0} role="region" aria-label="Données traitées">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500 dark:text-slate-400" style={{ letterSpacing: '0.08em' }}>
                {['Données', 'Finalité', 'Base légale', 'Conservation'].map(h => <th key={h} scope="col" className="px-2 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {DATA.map(d => (
                <tr key={d.what} className="border-t border-slate-200 dark:border-slate-800 align-top">
                  <th scope="row" className="px-2 py-3 text-left font-semibold text-ink dark:text-slate-100">{d.what}</th>
                  <td className="px-2 py-3">{d.why}</td>
                  <td className="px-2 py-3">{d.basis}</td>
                  <td className="px-2 py-3">{d.kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <P>L'e-mail, le mot de passe et le nom affiché sont nécessaires pour créer un compte ; sans compte, les chansons publiques restent consultables. Aucune décision automatisée ni aucun profilage. Vos données ne sont ni vendues ni utilisées pour de la publicité.</P>
      </Section>

      <Section title="Qui peut voir vos contenus">
        <List>
          <li>Chansons publiques, leurs commentaires et votre nom affiché : tout le monde.</li>
          <li>Chansons et setlists de groupe : les membres du groupe.</li>
          <li>Chansons privées : vous, et les administrateurs d'Unison pour la modération et la maintenance.</li>
          <li>Favoris et setlists personnelles : vous seul dans l'application.</li>
        </List>
      </Section>

      <Section title="Prestataires et tiers">
        <List>
          <li><strong>Supabase Pte. Ltd.</strong> (Singapour) : comptes et base de données, hébergés en Irlande (Union européenne). Les accès depuis Singapour ou les États-Unis sont encadrés par les clauses contractuelles types de la Commission européenne. <External href="https://supabase.com/privacy">Confidentialité de Supabase</External></li>
          <li><strong>Hostinger International Ltd.</strong> (Chypre) : hébergement du site, et du serveur qui reçoit le formulaire de contact (France). <External href="https://www.hostinger.com/legal/privacy-policy">Confidentialité de Hostinger</External></li>
          <li><strong>Google (Gmail)</strong> : messagerie qui reçoit les messages du formulaire de contact. Des transferts vers les États-Unis sont possibles. <External href="https://policies.google.com/privacy?hl=fr">Confidentialité de Google</External></li>
          <li><strong>YouTube (Google)</strong> : uniquement si vous affichez la vidéo d'une chanson. Rien n'est chargé avant votre clic.</li>
          <li><strong>Notion</strong> : uniquement si vous ouvrez le lien « Documentation », qui quitte Unison.</li>
        </List>
        <P>Les polices, les styles et les scripts sont servis par Unison.</P>
      </Section>

      <Section title="Stockage sur votre appareil">
        <P>Unison n'utilise ni cookie publicitaire ni mesure d'audience. Sont enregistrés dans votre navigateur, pour le seul fonctionnement du service : votre session de connexion, le thème choisi, la fermeture du bandeau d'installation, et les fichiers de l'application pour le mode hors ligne. Ces éléments ne demandent pas de consentement ; effacer les données du site dans votre navigateur les supprime.</P>
      </Section>

      <Section title="Vos droits">
        <P>Vous pouvez accéder à vos données, les rectifier, les effacer, les récupérer, en limiter l'usage ou vous opposer aux traitements fondés sur l'intérêt légitime.</P>
        <List>
          <li>Corriger, exporter ou supprimer votre compte : depuis {connected ? <button type="button" onClick={() => onNavigate('profile')} className={linkCls}>votre profil</button> : 'votre profil, une fois connecté'}.</li>
          <li>Toute autre demande, ou si vous n'avez plus accès à votre compte : par le {contact}. Réponse sous un mois.</li>
          <li>Si la réponse ne vous convient pas : réclamation auprès de la <External href="https://www.cnil.fr/fr/plaintes">CNIL</External>.</li>
        </List>
      </Section>

      <Section title="Si vous supprimez votre compte">
        <P>Compte, chansons privées, setlists personnelles, favoris et commentaires sont effacés immédiatement de la base. Vos chansons publiques ou partagées restent disponibles sous « Compte supprimé », sans lien avec vous, pour ne pas casser les setlists des autres. Vos groupes passent à un autre membre, ou sont supprimés s'il n'y en a pas. Des copies peuvent subsister dans les sauvegardes et journaux de Supabase jusqu'à leur expiration.</P>
      </Section>
    </>
  );
};

const Legal: React.FC<LegalPageProps> = ({ onNavigate }) => (
  <>
    <Section title="Éditeur">
      <P>Unison est édité à titre personnel par Gautier Baleda, également directeur de la publication.</P>
      <P>Contact : <button type="button" onClick={() => onNavigate('contact')} className={linkCls}>formulaire de contact</button>.</P>
    </Section>
    <Section title="Hébergement">
      <P>Site : Hostinger International Ltd., 61 Lordou Vironos Street, 6023 Larnaca, Chypre. <External href="https://www.hostinger.com/contacts">hostinger.com/contacts</External></P>
      <P>Base de données et comptes : Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513. Données hébergées en Irlande. <External href="https://supabase.com">supabase.com</External></P>
    </Section>
    <Section title="Contenus">
      <P>Les fiches sont publiées par les utilisateurs, qui en sont responsables. Les œuvres citées restent la propriété de leurs auteurs et éditeurs. Pour signaler un contenu illicite ou demander un retrait, indiquez le titre de la chanson et le motif via le <button type="button" onClick={() => onNavigate('contact')} className={linkCls}>formulaire de contact</button>.</P>
    </Section>
    <Section title="Données personnelles">
      <P>Voir la <button type="button" onClick={() => onNavigate('privacy')} className={linkCls}>politique de confidentialité</button>.</P>
    </Section>
    <Section title="Polices">
      <P>Red Hat Display, Text et Mono, et Atkinson Hyperlegible Mono, sous licence SIL Open Font License 1.1.</P>
    </Section>
  </>
);

/** Politique de confidentialité et mentions légales, accessibles avec ou sans connexion. */
const LegalPage: React.FC<LegalPageProps> = (props) => {
  // Les liens d'accès sont en bas de page : on remonte au titre à l'ouverture.
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.closest('.overflow-y-auto')?.scrollTo(0, 0); }, [props.page]);
  return (
  <article ref={ref} className="max-w-[860px] mx-auto flex flex-col gap-9 text-ink dark:text-slate-100">
    <header>
      <h1 className="m-0 font-display font-extrabold text-4xl" style={{ letterSpacing: '-0.025em' }}>
        {props.page === 'privacy' ? 'Politique de confidentialité' : 'Mentions légales'}
      </h1>
      <p className="mt-1.5 mb-0 text-slate-600 dark:text-slate-400">Mise à jour le {UPDATED}</p>
    </header>
    {props.page === 'privacy' ? <Privacy {...props} /> : <Legal {...props} />}
  </article>
  );
};

export default LegalPage;
