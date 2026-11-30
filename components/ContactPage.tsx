import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CONTACT_TYPES, MESSAGE_MAX, MESSAGE_MIN, sendContact, type ContactType } from '../lib/contact';
import { alertCls, inputCls, labelCls, primaryBtn, secondaryBtn } from './ui/styles';

interface ContactPageProps {
  /** Adresse du compte connecté, pour préremplir le champ. */
  userEmail?: string;
  connected: boolean;
}

const ContactPage: React.FC<ContactPageProps> = ({ userEmail, connected }) => {
  const [type, setType] = useState<ContactType>('contact');
  const [email, setEmail] = useState(userEmail || '');
  const [message, setMessage] = useState('');
  const [trap, setTrap] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const openedAt = useRef(Date.now());
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (sentTo) doneRef.current?.focus(); }, [sentTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < MESSAGE_MIN) {
      setError(`Le message doit contenir au moins ${MESSAGE_MIN} caractères.`);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await sendContact({
        type,
        email: email.trim(),
        message: message.trim(),
        connecte: connected,
        duree: Date.now() - openedAt.current,
        site_web: trap
      });
      setSentTo(email.trim());
      setMessage('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const startOver = () => {
    openedAt.current = Date.now();
    setSentTo(null);
  };

  if (sentTo) {
    return (
      <section className="max-w-[640px] mx-auto flex flex-col gap-4 text-ink dark:text-slate-100">
        <h1 ref={doneRef} tabIndex={-1} className="m-0 font-display font-extrabold text-4xl outline-none" style={{ letterSpacing: '-0.025em' }}>Message envoyé</h1>
        <p role="status" className={alertCls('success')}>
          Votre demande est bien partie. Un e-mail de confirmation est en route vers <span className="break-all">{sentTo}</span>.
        </p>
        <button type="button" onClick={startOver} className={secondaryBtn + ' self-start'}>Écrire un autre message</button>
      </section>
    );
  }

  return (
    <div className="max-w-[640px] mx-auto flex flex-col gap-7 text-ink dark:text-slate-100">
      <header>
        <h1 className="m-0 font-display font-extrabold text-4xl" style={{ letterSpacing: '-0.025em' }}>Contact</h1>
        <p className="mt-1.5 mb-0 text-slate-600 dark:text-slate-400">Une question, un problème, une idée pour Unison : écrivez-nous.</p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Type de demande</span>
          <select value={type} onChange={(e) => setType(e.target.value as ContactType)} className={inputCls}>
            {CONTACT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>E-mail</span>
          <input
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="vous@exemple.fr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-message" className={labelCls}>Message</label>
          <textarea
            id="contact-message"
            required
            rows={8}
            minLength={MESSAGE_MIN}
            maxLength={MESSAGE_MAX}
            aria-describedby="contact-message-hint"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={inputCls.replace('h-11', 'min-h-[180px] py-2.5') + ' resize-y'}
          />
          <span id="contact-message-hint" className="text-sm text-slate-500 dark:text-slate-400">
            {type === 'bug'
              ? 'Décrivez ce que vous faisiez, ce qui s’est passé, et votre appareil ou navigateur.'
              : `De ${MESSAGE_MIN} à ${MESSAGE_MAX} caractères.`}
          </span>
        </div>

        {/* Piège à robots : hors écran, hors tabulation et ignoré des lecteurs d'écran. */}
        <div aria-hidden="true" className="absolute w-px h-px overflow-hidden" style={{ left: -9999 }}>
          <label>
            Ne pas remplir
            <input type="text" name="u_extra" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
          </label>
        </div>

        {error && <p role="alert" className={alertCls('error')}>{error}</p>}

        <button type="submit" disabled={sending} className={primaryBtn + ' self-start'}>
          {sending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {sending ? 'Envoi…' : 'Envoyer'}
        </button>

        <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
          Votre e-mail et votre message servent uniquement à traiter votre demande et à vous répondre. Ils sont conservés 12 mois au plus,
          puis supprimés. Pour les consulter ou les faire effacer avant, répondez à l'e-mail de confirmation.
        </p>
      </form>
    </div>
  );
};

export default ContactPage;
