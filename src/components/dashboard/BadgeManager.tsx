'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { feedbackText, type FeedbackMessage } from '@/src/lib/ui/message';

type Badge = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
};

async function call(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || 'Opération impossible.');
  return data;
}

const ICONS = ['star', 'zap', 'target', 'trophy', 'flame', 'award'];

export default function BadgeManager({ initial }: { initial: Badge[] }) {
  const router = useRouter();
  const [badges, setBadges] = useState(initial);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('award');
  const [xpReward, setXpReward] = useState('0');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<FeedbackMessage | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (text: string) => setMessage({ text, tone: 'success' });
  const fail = (error: unknown, fallback: string) =>
    setMessage({ text: feedbackText(error, fallback), tone: 'error' });

  function resetForm() {
    setEditingId(null);
    setSlug('');
    setName('');
    setDescription('');
    setIcon('award');
    setXpReward('0');
  }

  function edit(badge: Badge) {
    setEditingId(badge.id);
    setSlug(badge.slug);
    setName(badge.name);
    setDescription(badge.description);
    setIcon(badge.icon);
    setXpReward(String(badge.xp_reward));
    setMessage({ text: 'Modifiez les informations du badge.', tone: 'info' });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const xp = Number.parseInt(xpReward, 10);
    try {
      if (editingId) {
        await call(`/api/admin/badges/${editingId}`, 'PATCH', { name, description, icon, xp_reward: xp });
        setBadges((current) => current.map((b) => b.id === editingId ? { ...b, name, description, icon, xp_reward: xp } : b));
        notify('Badge mis à jour.');
      } else {
        const data = await call('/api/admin/badges', 'POST', { slug, name, description, icon, xp_reward: xp });
        setBadges((current) => [...current, { id: data.id, slug, name, description, icon, xp_reward: xp }]);
        notify('Badge créé.');
      }
      resetForm();
      router.refresh();
    } catch (error) {
      fail(error, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(badge: Badge) {
    if (!window.confirm(`Supprimer le badge « ${badge.name} » ?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await call(`/api/admin/badges/${badge.id}`, 'DELETE');
      setBadges((current) => current.filter((b) => b.id !== badge.id));
      if (editingId === badge.id) resetForm();
      notify('Badge supprimé.');
      router.refresh();
    } catch (error) {
      fail(error, 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="management-card">
      <div className="management-card__head">
        <div>
          <p className="eyebrow">GAMIFICATION</p>
          <h2>Badges et récompenses</h2>
        </div>
        <span>{badges.length} badges</span>
      </div>

      {message ? (
        <p
          className="management-message"
          data-tone={message.tone}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}

      <div className="management-list" style={{ marginTop: '1rem' }}>
        {badges.map((badge) => (
          <article className="management-row" key={badge.id}>
            <div>
              <b>{badge.name}</b>
              <small>/{badge.slug} · Icône : {badge.icon} · {badge.xp_reward} XP</small>
            </div>
            <div className="management-row__actions">
              <button className="button button--ghost button--small" type="button" disabled={busy} onClick={() => edit(badge)}>
                Modifier
              </button>
              <button className="button button--ghost button--small" type="button" disabled={busy} onClick={() => void remove(badge)}>
                Supprimer
              </button>
            </div>
          </article>
        ))}
        {!badges.length && <p className="management-muted">Aucun badge configuré.</p>}
      </div>

      <form className="management-form" onSubmit={save} style={{ marginTop: '1.5rem' }}>
        <h3>{editingId ? 'Modifier un badge' : 'Créer un badge'}</h3>
        <label>
          Slug unique
          <input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} value={slug} disabled={Boolean(editingId)} onChange={(event) => setSlug(event.target.value)} placeholder="ex. expert-reseau" />
        </label>
        <label>
          Nom
          <input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="ex. Expert Réseau" />
        </label>
        <label>
          Description
          <textarea maxLength={250} value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label>
          Icône
          <select value={icon} onChange={(event) => setIcon(event.target.value)}>
            {ICONS.map((i) => <option value={i} key={i}>{i}</option>)}
          </select>
        </label>
        <label>
          XP Récompense
          <input type="number" min="0" max="1000" value={xpReward} onChange={(event) => setXpReward(event.target.value)} required />
        </label>
        <div className="management-row__actions">
          <button className="button button--primary" disabled={busy}>
            {editingId ? 'Enregistrer' : 'Créer le badge'}
          </button>
          {editingId && <button className="button button--ghost" type="button" onClick={resetForm}>Annuler</button>}
          <a className="button button--ghost" href="/api/admin/attempts/export" style={{ marginLeft: 'auto' }}>
            Exporter les tentatives (CSV)
          </a>
        </div>
      </form>
    </section>
  );
}
