import React, { useEffect, useMemo, useState } from 'react';

type Stage = 'Wishlist' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

const STAGES: Stage[] = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

const STAGE_COLOR: Record<Stage, string> = {
  Wishlist: 'bg-gray-200 text-gray-800',
  Applied: 'bg-blue-200 text-blue-900',
  Interview: 'bg-yellow-200 text-yellow-900',
  Offer: 'bg-green-200 text-green-900',
  Rejected: 'bg-red-200 text-red-900',
};

type RoleType = 'Marketing' | 'Founder/Exec' | 'Technical' | 'Investor' | 'Other';

type OutreachState = 'Not contacted' | 'Sent' | 'Replied' | 'Ghosted' | 'Referred';

interface Contact {
  id: string;
  name: string;
  title: string;
  roleType: RoleType;
  // 5 dimensions from the article
  relevance: number; // 0-30
  seniority: number; // 0-20
  warmth: number; // 0-25
  activity: number; // 0-15
  recency: number; // 0-10
  outreach: OutreachState;
  notes: string;
}

interface Application {
  id: string;
  company: string;
  role: string;
  location: string;
  link: string;
  stage: Stage;
  appliedOn: string;
  nextStep: string;
  notes: string;
  contacts: Contact[];
}

const STORAGE_KEY = 'jobtracker.v1';

const uid = () => Math.random().toString(36).slice(2, 10);

const today = () => new Date().toISOString().slice(0, 10);

const loadApps = (): Application[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Application[];
  } catch {
    return [];
  }
};

const saveApps = (apps: Application[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
};

const contactScore = (c: Contact) =>
  c.relevance + c.seniority + c.warmth + c.activity + c.recency;

const blankContact = (): Contact => ({
  id: uid(),
  name: '',
  title: '',
  roleType: 'Other',
  relevance: 0,
  seniority: 0,
  warmth: 0,
  activity: 0,
  recency: 0,
  outreach: 'Not contacted',
  notes: '',
});

const blankApp = (): Application => ({
  id: uid(),
  company: '',
  role: '',
  location: '',
  link: '',
  stage: 'Wishlist',
  appliedOn: today(),
  nextStep: '',
  notes: '',
  contacts: [],
});

const JobTracker: React.FC = () => {
  const [apps, setApps] = useState<Application[]>(() => loadApps());
  const [filter, setFilter] = useState<'All' | Stage>('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Application | null>(null);

  useEffect(() => {
    saveApps(apps);
  }, [apps]);

  const filtered = useMemo(() => {
    return apps
      .filter((a) => filter === 'All' || a.stage === filter)
      .filter((a) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          a.company.toLowerCase().includes(q) ||
          a.role.toLowerCase().includes(q) ||
          a.contacts.some((c) => c.name.toLowerCase().includes(q))
        );
      });
  }, [apps, filter, search]);

  const stats = useMemo(() => {
    const byStage: Record<Stage, number> = {
      Wishlist: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    let totalContacts = 0;
    let replied = 0;
    let referred = 0;
    apps.forEach((a) => {
      byStage[a.stage] += 1;
      a.contacts.forEach((c) => {
        totalContacts += 1;
        if (c.outreach === 'Replied') replied += 1;
        if (c.outreach === 'Referred') referred += 1;
      });
    });
    return { byStage, totalContacts, replied, referred };
  }, [apps]);

  const upsertApp = (a: Application) => {
    setApps((prev) => {
      const idx = prev.findIndex((p) => p.id === a.id);
      if (idx === -1) return [a, ...prev];
      const next = [...prev];
      next[idx] = a;
      return next;
    });
  };

  const deleteApp = (id: string) => {
    if (!confirm('Delete this application?')) return;
    setApps((prev) => prev.filter((a) => a.id !== id));
  };

  const moveStage = (id: string, stage: Stage) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, stage } : a)));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(apps, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobtracker-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Application[];
        if (Array.isArray(parsed)) setApps(parsed);
      } catch {
        alert('Invalid file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">Job Application Tracker</h1>
        <p className="text-gray-600">
          Track applications, score the right contacts to ask for referrals, and manage outreach.
        </p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {STAGES.map((s) => (
          <div key={s} className="border rounded p-3">
            <div className={`text-xs font-semibold inline-block px-2 py-0.5 rounded ${STAGE_COLOR[s]}`}>
              {s}
            </div>
            <div className="text-2xl font-bold mt-1">{stats.byStage[s]}</div>
          </div>
        ))}
      </section>

      <section className="mb-6 p-3 border rounded bg-gray-50">
        <div className="flex flex-wrap gap-4 text-sm">
          <span><b>{stats.totalContacts}</b> contacts</span>
          <span><b>{stats.replied}</b> replies</span>
          <span><b>{stats.referred}</b> referrals</span>
          <span>
            Reply rate:{' '}
            <b>
              {stats.totalContacts
                ? Math.round((stats.replied / stats.totalContacts) * 100)
                : 0}
              %
            </b>
          </span>
        </div>
      </section>

      <section className="flex flex-wrap gap-2 mb-4 items-center">
        <button
          onClick={() => setEditing(blankApp())}
          className="bg-blue-600 text-white px-3 py-2 rounded"
        >
          + New Application
        </button>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Stage | 'All')}
          className="border p-2 rounded"
        >
          <option value="All">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, role, contact..."
          className="border p-2 rounded flex-1 min-w-[200px]"
        />
        <button onClick={exportJson} className="border px-3 py-2 rounded">Export</button>
        <label className="border px-3 py-2 rounded cursor-pointer">
          Import
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
            }}
          />
        </label>
      </section>

      <section className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-gray-500 text-center p-8 border rounded border-dashed">
            No applications yet. Click "+ New Application" to get started.
          </div>
        )}
        {filtered.map((a) => (
          <ApplicationCard
            key={a.id}
            app={a}
            onEdit={() => setEditing(a)}
            onDelete={() => deleteApp(a.id)}
            onStage={(s) => moveStage(a.id, s)}
          />
        ))}
      </section>

      {editing && (
        <ApplicationModal
          app={editing}
          onClose={() => setEditing(null)}
          onSave={(a) => {
            upsertApp(a);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
};

const ApplicationCard: React.FC<{
  app: Application;
  onEdit: () => void;
  onDelete: () => void;
  onStage: (s: Stage) => void;
}> = ({ app, onEdit, onDelete, onStage }) => {
  const topContacts = [...app.contacts]
    .sort((a, b) => contactScore(b) - contactScore(a))
    .slice(0, 3);

  return (
    <div className="border rounded p-4">
      <div className="flex flex-wrap justify-between gap-2 items-start">
        <div>
          <h3 className="text-lg font-semibold">
            {app.company || 'Untitled'} — <span className="font-normal">{app.role}</span>
          </h3>
          <div className="text-sm text-gray-600">
            {app.location && <>{app.location} · </>}
            Applied {app.appliedOn}
            {app.link && (
              <>
                {' · '}
                <a
                  href={app.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 underline"
                >
                  link
                </a>
              </>
            )}
          </div>
        </div>
        <div className="flex gap-2 items-center">
          <select
            value={app.stage}
            onChange={(e) => onStage(e.target.value as Stage)}
            className={`text-xs font-semibold px-2 py-1 rounded ${STAGE_COLOR[app.stage]}`}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={onEdit} className="border px-2 py-1 rounded text-sm">Edit</button>
          <button onClick={onDelete} className="border px-2 py-1 rounded text-sm text-red-600">
            Delete
          </button>
        </div>
      </div>

      {app.nextStep && (
        <div className="text-sm mt-2">
          <b>Next:</b> {app.nextStep}
        </div>
      )}

      {topContacts.length > 0 && (
        <div className="mt-3">
          <div className="text-xs uppercase text-gray-500 mb-1">Top contacts</div>
          <div className="space-y-1">
            {topContacts.map((c) => (
              <div key={c.id} className="flex justify-between text-sm border-l-2 border-blue-400 pl-2">
                <span>
                  <b>{c.name || 'Unnamed'}</b>
                  {c.title && <> — {c.title}</>}
                  <span className="ml-2 text-xs text-gray-500">[{c.outreach}]</span>
                </span>
                <span className="text-xs font-mono">{contactScore(c)}/100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const ApplicationModal: React.FC<{
  app: Application;
  onClose: () => void;
  onSave: (a: Application) => void;
}> = ({ app, onClose, onSave }) => {
  const [draft, setDraft] = useState<Application>(app);

  const update = (patch: Partial<Application>) => setDraft({ ...draft, ...patch });

  const updateContact = (id: string, patch: Partial<Contact>) => {
    setDraft({
      ...draft,
      contacts: draft.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const addContact = () =>
    setDraft({ ...draft, contacts: [...draft.contacts, blankContact()] });

  const removeContact = (id: string) =>
    setDraft({ ...draft, contacts: draft.contacts.filter((c) => c.id !== id) });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center p-4 overflow-auto z-50">
      <div className="bg-white rounded shadow-lg max-w-3xl w-full p-6 my-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {app.company ? 'Edit application' : 'New application'}
          </h2>
          <button onClick={onClose} className="text-gray-500">✕</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Company">
            <input
              value={draft.company}
              onChange={(e) => update({ company: e.target.value })}
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Role">
            <input
              value={draft.role}
              onChange={(e) => update({ role: e.target.value })}
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Location">
            <input
              value={draft.location}
              onChange={(e) => update({ location: e.target.value })}
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Job link">
            <input
              value={draft.link}
              onChange={(e) => update({ link: e.target.value })}
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Stage">
            <select
              value={draft.stage}
              onChange={(e) => update({ stage: e.target.value as Stage })}
              className="border p-2 rounded w-full"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Applied on">
            <input
              type="date"
              value={draft.appliedOn}
              onChange={(e) => update({ appliedOn: e.target.value })}
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Next step" full>
            <input
              value={draft.nextStep}
              onChange={(e) => update({ nextStep: e.target.value })}
              placeholder="e.g. Follow up with referrer Friday"
              className="border p-2 rounded w-full"
            />
          </Field>
          <Field label="Notes" full>
            <textarea
              value={draft.notes}
              onChange={(e) => update({ notes: e.target.value })}
              className="border p-2 rounded w-full"
              rows={3}
            />
          </Field>
        </div>

        <div className="mt-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">
              Contacts at {draft.company || 'this company'}
            </h3>
            <button onClick={addContact} className="text-sm border px-2 py-1 rounded">
              + Add contact
            </button>
          </div>
          <p className="text-xs text-gray-500 mb-2">
            Score each contact across 5 dimensions (out of 100). Top scorers are who to ask first.
          </p>
          {draft.contacts.length === 0 && (
            <div className="text-sm text-gray-500 border rounded border-dashed p-3 text-center">
              No contacts yet.
            </div>
          )}
          <div className="space-y-3">
            {draft.contacts.map((c) => (
              <ContactRow
                key={c.id}
                contact={c}
                onChange={(patch) => updateContact(c.id, patch)}
                onRemove={() => removeContact(c.id)}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="border px-4 py-2 rounded">Cancel</button>
          <button
            onClick={() => onSave(draft)}
            className="bg-blue-600 text-white px-4 py-2 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; full?: boolean; children: React.ReactNode }> = ({
  label,
  full,
  children,
}) => (
  <label className={`block text-sm ${full ? 'md:col-span-2' : ''}`}>
    <span className="block text-gray-700 mb-1">{label}</span>
    {children}
  </label>
);

const ContactRow: React.FC<{
  contact: Contact;
  onChange: (patch: Partial<Contact>) => void;
  onRemove: () => void;
}> = ({ contact, onChange, onRemove }) => {
  const score = contactScore(contact);
  return (
    <div className="border rounded p-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
        <input
          value={contact.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Name"
          className="border p-2 rounded"
        />
        <input
          value={contact.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Title"
          className="border p-2 rounded"
        />
        <select
          value={contact.roleType}
          onChange={(e) => onChange({ roleType: e.target.value as RoleType })}
          className="border p-2 rounded"
        >
          {(['Marketing', 'Founder/Exec', 'Technical', 'Investor', 'Other'] as RoleType[]).map(
            (r) => (
              <option key={r} value={r}>{r}</option>
            ),
          )}
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
        <ScoreInput
          label="Relevance"
          max={30}
          value={contact.relevance}
          onChange={(v) => onChange({ relevance: v })}
        />
        <ScoreInput
          label="Seniority"
          max={20}
          value={contact.seniority}
          onChange={(v) => onChange({ seniority: v })}
        />
        <ScoreInput
          label="Warmth"
          max={25}
          value={contact.warmth}
          onChange={(v) => onChange({ warmth: v })}
        />
        <ScoreInput
          label="Activity"
          max={15}
          value={contact.activity}
          onChange={(v) => onChange({ activity: v })}
        />
        <ScoreInput
          label="Recency"
          max={10}
          value={contact.recency}
          onChange={(v) => onChange({ recency: v })}
        />
      </div>

      <div className="flex flex-wrap gap-2 items-center mb-2">
        <span className="text-sm">
          <b>Score:</b> {score}/100
        </span>
        <select
          value={contact.outreach}
          onChange={(e) => onChange({ outreach: e.target.value as OutreachState })}
          className="border p-1 rounded text-sm"
        >
          {(['Not contacted', 'Sent', 'Replied', 'Ghosted', 'Referred'] as OutreachState[]).map(
            (o) => (
              <option key={o} value={o}>{o}</option>
            ),
          )}
        </select>
        <button onClick={onRemove} className="ml-auto text-red-600 text-sm">Remove</button>
      </div>

      <textarea
        value={contact.notes}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Notes / drafted message"
        className="border p-2 rounded w-full text-sm"
        rows={2}
      />
    </div>
  );
};

const ScoreInput: React.FC<{
  label: string;
  max: number;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, max, value, onChange }) => (
  <label className="block text-xs">
    <span className="block text-gray-600">
      {label} <span className="text-gray-400">/{max}</span>
    </span>
    <input
      type="number"
      min={0}
      max={max}
      value={value}
      onChange={(e) => {
        const n = Math.max(0, Math.min(max, Number(e.target.value) || 0));
        onChange(n);
      }}
      className="border p-1 rounded w-full"
    />
  </label>
);

export default JobTracker;
