'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { renderMarkdown } from '@/src/lib/markdown';
import { feedbackText, type FeedbackMessage } from '@/src/lib/ui/message';

type Lesson = {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: 'draft' | 'published';
  sort_order: number;
  module_id: string | null;
};

type Module = {
  id: string;
  title: string;
  sort_order: number;
};

type LessonManagerProps = {
  courseId: string;
  initial: Lesson[];
  modules: Module[];
  modulesReady: boolean;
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

export default function LessonManager({
  courseId,
  initial,
  modules: initialModules,
  modulesReady,
}: LessonManagerProps) {
  const router = useRouter();
  const titleInput = useRef<HTMLInputElement>(null);
  const [lessons, setLessons] = useState(initial);
  const [modules, setModules] = useState(initialModules);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [moduleEditTitle, setModuleEditTitle] = useState('');
  const [message, setMessage] = useState<FeedbackMessage | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (text: string) => setMessage({ text, tone: 'success' });
  const fail = (error: unknown, fallback: string) =>
    setMessage({ text: feedbackText(error, fallback), tone: 'error' });

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setContent('');
    setModuleId('');
  }

  function edit(lesson: Lesson) {
    setEditingId(lesson.id);
    setTitle(lesson.title);
    setSlug(lesson.slug);
    setContent(lesson.content);
    setModuleId(lesson.module_id ?? '');
    setMessage({ text: 'Modifiez les champs puis enregistrez la leçon.', tone: 'info' });
    window.requestAnimationFrame(() => {
      document.getElementById('lesson-form')?.scrollIntoView({ block: 'start' });
      titleInput.current?.focus();
    });
  }

  function moduleName(id: string | null) {
    if (!id) return 'Sans module';
    return modules.find((module) => module.id === id)?.title ?? 'Sans module';
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (editingId) {
        const patch: Record<string, unknown> = { title, slug, content };
        if (modulesReady) patch.module_id = moduleId || null;
        await call(`/api/admin/lessons/${editingId}`, 'PATCH', patch);
        setLessons((current) =>
          current.map((lesson) =>
            lesson.id === editingId
              ? { ...lesson, title, slug, content, module_id: modulesReady ? moduleId || null : lesson.module_id }
              : lesson,
          ),
        );
        notify('Leçon mise à jour.');
      } else {
        const payload: Record<string, unknown> = {
          course_id: courseId,
          title,
          slug,
          content,
          status: 'draft',
          sort_order: lessons.length,
        };
        if (modulesReady) payload.module_id = moduleId || null;
        const data = await call('/api/admin/lessons', 'POST', payload);
        setLessons((current) => [
          ...current,
          {
            id: data.id,
            title,
            slug,
            content,
            status: 'draft',
            sort_order: current.length,
            module_id: modulesReady ? moduleId || null : null,
          },
        ]);
        notify('Leçon créée en brouillon.');
      }
      resetForm();
      router.refresh();
    } catch (error) {
      fail(error, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(lesson: Lesson) {
    setBusy(true);
    setMessage(null);
    try {
      const status = lesson.status === 'published' ? 'draft' : 'published';
      await call(`/api/admin/lessons/${lesson.id}`, 'PATCH', { status });
      setLessons((current) =>
        current.map((item) => (item.id === lesson.id ? { ...item, status } : item)),
      );
      notify(`Leçon ${status === 'published' ? 'publiée' : 'dépubliée'}.`);
      router.refresh();
    } catch (error) {
      fail(error, 'Publication impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(lesson: Lesson) {
    if (!window.confirm(`Supprimer « ${lesson.title} » et sa progression associée ?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await call(`/api/admin/lessons/${lesson.id}`, 'DELETE');
      setLessons((current) => current.filter((item) => item.id !== lesson.id));
      if (editingId === lesson.id) resetForm();
      notify('Leçon supprimée.');
      router.refresh();
    } catch (error) {
      fail(error, 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, offset: -1 | 1) {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= lessons.length) return;
    const reordered = [...lessons];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setBusy(true);
    setMessage(null);
    try {
      await Promise.all(
        reordered.map((lesson, position) =>
          call(`/api/admin/lessons/${lesson.id}`, 'PATCH', { sort_order: position }),
        ),
      );
      setLessons(reordered.map((lesson, position) => ({ ...lesson, sort_order: position })));
      notify('Ordre des leçons enregistré.');
      router.refresh();
    } catch (error) {
      fail(
        error,
        'Réordonnancement impossible. Actualisez pour vérifier l’ordre sauvegardé.',
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addModule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const data = await call('/api/admin/modules', 'POST', {
        course_id: courseId,
        title: moduleTitle,
        sort_order: modules.length,
      });
      setModules((current) => [
        ...current,
        { id: data.id, title: moduleTitle.trim(), sort_order: current.length },
      ]);
      setModuleTitle('');
      notify('Module créé.');
      router.refresh();
    } catch (error) {
      fail(error, 'Création du module impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function renameModule(module: Module) {
    setBusy(true);
    setMessage(null);
    try {
      await call(`/api/admin/modules/${module.id}`, 'PATCH', { title: moduleEditTitle });
      setModules((current) =>
        current.map((item) =>
          item.id === module.id ? { ...item, title: moduleEditTitle.trim() } : item,
        ),
      );
      setEditingModuleId(null);
      setModuleEditTitle('');
      notify('Module renommé.');
      router.refresh();
    } catch (error) {
      fail(error, 'Renommage impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function removeModule(module: Module) {
    if (
      !window.confirm(
        `Supprimer le module « ${module.title} » ? Les leçons seront conservées sans module.`,
      )
    ) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await call(`/api/admin/modules/${module.id}`, 'DELETE');
      setModules((current) => current.filter((item) => item.id !== module.id));
      setLessons((current) =>
        current.map((lesson) =>
          lesson.module_id === module.id ? { ...lesson, module_id: null } : lesson,
        ),
      );
      notify('Module supprimé, leçons conservées.');
      router.refresh();
    } catch (error) {
      fail(error, 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function moveModule(index: number, offset: -1 | 1) {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= modules.length) return;
    const reordered = [...modules];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setBusy(true);
    setMessage(null);
    try {
      await Promise.all(
        reordered.map((module, position) =>
          call(`/api/admin/modules/${module.id}`, 'PATCH', { sort_order: position }),
        ),
      );
      setModules(reordered.map((module, position) => ({ ...module, sort_order: position })));
      notify('Ordre des modules enregistré.');
      router.refresh();
    } catch (error) {
      fail(error, 'Réordonnancement impossible.');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const publishedLessons = lessons.filter(
    (lesson) => lesson.status === 'published',
  ).length;

  return (
    <div className="management-stack">
      <div className="nl-admin-subhead">
        <h2>Modules</h2>
        <p>
          {modules.length} module{modules.length > 1 ? 's' : ''} ·{' '}
          {lessons.length} leçon{lessons.length > 1 ? 's' : ''}
        </p>
      </div>
      {!modulesReady ? (
        <p className="management-muted">
          La table des modules n’est pas encore disponible sur cet environnement.
          Appliquez la migration <code>20261203000100_modules_feedback_certificates.sql</code>,
          puis rechargez la page.
        </p>
      ) : (
        <>
          <div className="management-list">
            {modules.map((module, index) => (
              <article className="management-row" key={module.id}>
                <div>
                  {editingModuleId === module.id ? (
                    <input
                      value={moduleEditTitle}
                      maxLength={160}
                      onChange={(event) => setModuleEditTitle(event.target.value)}
                      aria-label={`Nouveau titre du module ${module.title}`}
                    />
                  ) : (
                    <b>{module.title}</b>
                  )}
                  <small>
                    {lessons.filter((lesson) => lesson.module_id === module.id).length} leçon
                    {lessons.filter((lesson) => lesson.module_id === module.id).length > 1
                      ? 's'
                      : ''}
                  </small>
                </div>
                <div className="management-row__actions">
                  <button
                    className="button button--ghost button--small"
                    type="button"
                    disabled={busy || index === 0}
                    aria-label={`Monter ${module.title}`}
                    onClick={() => void moveModule(index, -1)}
                  >
                    <ChevronUp size={14} aria-hidden="true" />
                  </button>
                  <button
                    className="button button--ghost button--small"
                    type="button"
                    disabled={busy || index === modules.length - 1}
                    aria-label={`Descendre ${module.title}`}
                    onClick={() => void moveModule(index, 1)}
                  >
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  {editingModuleId === module.id ? (
                    <>
                      <button
                        className="button button--primary button--small"
                        type="button"
                        disabled={busy || !moduleEditTitle.trim()}
                        onClick={() => void renameModule(module)}
                      >
                        Enregistrer
                      </button>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => {
                          setEditingModuleId(null);
                          setModuleEditTitle('');
                        }}
                      >
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button
                      className="button button--secondary button--small"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingModuleId(module.id);
                        setModuleEditTitle(module.title);
                      }}
                    >
                      Renommer
                    </button>
                  )}
                  <button
                    className="button button--ghost button--small"
                    type="button"
                    disabled={busy}
                    onClick={() => void removeModule(module)}
                  >
                    Supprimer
                  </button>
                </div>
              </article>
            ))}
            {!modules.length && (
              <p className="management-muted">
                Aucun module. Créez-en un pour regrouper les leçons du parcours.
              </p>
            )}
          </div>
          <form className="management-form" onSubmit={addModule}>
            <h3>Ajouter un module</h3>
            <label>
              Titre du module
              <input
                required
                maxLength={160}
                value={moduleTitle}
                onChange={(event) => setModuleTitle(event.target.value)}
                placeholder="Ex. Module 1 — Les fondamentaux"
              />
            </label>
            <button className="button button--secondary" disabled={busy || !moduleTitle.trim()}>
              Créer le module
            </button>
          </form>
        </>
      )}

      <div className="nl-admin-subhead">
        <h2>Leçons</h2>
        <p>
          {lessons.length} leçon{lessons.length > 1 ? 's' : ''} ·{' '}
          {publishedLessons} publiée{publishedLessons > 1 ? 's' : ''}
        </p>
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
      <div className="management-list">
        {lessons.map((lesson, index) => (
          <article className="management-row" key={lesson.id}>
            <div>
              <b>{index + 1}. {lesson.title}</b>
              <small>
                {lesson.slug} · {moduleName(lesson.module_id)}
              </small>
            </div>
            <div className="management-row__actions">
              <span className="nl-admin-badge" data-status={lesson.status}>
                {lesson.status === 'published' ? 'Publiée' : 'Brouillon'}
              </span>
              <button className="button button--ghost button--small" type="button" disabled={busy || index === 0} aria-label={`Monter ${lesson.title}`} onClick={() => void move(index, -1)}><ChevronUp size={14} aria-hidden="true" /></button>
              <button className="button button--ghost button--small" type="button" disabled={busy || index === lessons.length - 1} aria-label={`Descendre ${lesson.title}`} onClick={() => void move(index, 1)}><ChevronDown size={14} aria-hidden="true" /></button>
              <button className="button button--secondary button--small" type="button" disabled={busy} onClick={() => edit(lesson)}>Modifier</button>
              <button className="button button--secondary button--small" type="button" disabled={busy} onClick={() => void changeStatus(lesson)}>{lesson.status === 'published' ? 'Dépublier' : 'Publier'}</button>
              <button className="button button--ghost button--small" type="button" disabled={busy} onClick={() => void remove(lesson)}>Supprimer</button>
            </div>
          </article>
        ))}
        {!lessons.length && <p className="management-muted">Aucune leçon pour ce cours.</p>}
      </div>
      <form className="management-form" id="lesson-form" onSubmit={save}>
        <h3>{editingId ? 'Modifier la leçon' : 'Ajouter une leçon'}</h3>
        <label>Titre<input ref={titleInput} required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label>Slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} value={slug} onChange={(event) => setSlug(event.target.value)} /></label>
        {modulesReady ? (
          <label>
            Module
            <select value={moduleId} onChange={(event) => setModuleId(event.target.value)}>
              <option value="">Sans module</option>
              {modules.map((module) => (
                <option value={module.id} key={module.id}>{module.title}</option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Contenu (Markdown supporté)
          <textarea
            required
            maxLength={50000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
        {content.trim() && (
          <details className="nl-admin-preview">
            <summary>
              Aperçu en direct
              <span>{content.split(/\s+/).filter(Boolean).length} mots</span>
            </summary>
            <div className="nl-prose">
              {renderMarkdown(content)}
            </div>
          </details>
        )}
        <div className="management-row__actions">
          <button className="button button--primary" disabled={busy}>{busy ? 'Enregistrement…' : editingId ? 'Enregistrer les modifications' : 'Créer la leçon'}</button>
          {editingId && <button className="button button--ghost" type="button" onClick={resetForm}>Annuler</button>}
        </div>
      </form>
    </div>
  );
}
