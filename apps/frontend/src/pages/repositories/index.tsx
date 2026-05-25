import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { repositoriesApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

export default function Repositories() {
  const router = useRouter();
  const [repos, setRepos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncForm, setSyncForm] = useState({ owner: '', repo: '' });
  const [syncError, setSyncError] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    fetchRepos();
  }, []);

  async function fetchRepos() {
    try {
      const res = await repositoriesApi.list();
      setRepos(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleSync(e: React.FormEvent) {
    e.preventDefault();
    if (!syncForm.owner || !syncForm.repo) return;

    setSyncing(true);
    setSyncError('');
    try {
      await repositoriesApi.sync(syncForm.owner, syncForm.repo);
      setSyncForm({ owner: '', repo: '' });
      setShowForm(false);
      await fetchRepos();
    } catch (err: any) {
      setSyncError(err.response?.data?.error || 'Failed to sync repository');
    } finally {
      setSyncing(false);
    }
  }

  async function handleSyncPRs(id: string) {
    try {
      await repositoriesApi.syncPRs(id);
      alert('PRs synced successfully');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to sync PRs');
    }
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Repositories</h1>
          <p className="text-slate-400 mt-1">{repos.length} tracked</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Add Repository
        </button>
      </div>

      {showForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mb-6">
          <h2 className="text-white font-semibold mb-4">Sync from GitHub</h2>
          {syncError && (
            <div className="bg-red-900/30 border border-red-700 text-red-300 rounded-lg p-3 mb-4 text-sm">
              {syncError}
            </div>
          )}
          <form onSubmit={handleSync} className="flex gap-3 items-end">
            <div>
              <label className="block text-slate-400 text-sm mb-1">Owner</label>
              <input
                type="text"
                placeholder="octocat"
                value={syncForm.owner}
                onChange={(e) => setSyncForm({ ...syncForm, owner: e.target.value })}
                className="bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm w-40 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1">Repository</label>
              <input
                type="text"
                placeholder="hello-world"
                value={syncForm.repo}
                onChange={(e) => setSyncForm({ ...syncForm, repo: e.target.value })}
                className="bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm w-48 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={syncing}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Sync'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : repos.length === 0 ? (
        <div className="bg-slate-800 border border-slate-700 rounded-xl px-6 py-16 text-center">
          <p className="text-slate-400 text-lg">No repositories yet.</p>
          <p className="text-slate-500 text-sm mt-2">Add one using the button above.</p>
        </div>
      ) : (
        <div className="bg-slate-800 border border-slate-700 rounded-xl divide-y divide-slate-700">
          {repos.map((repo) => (
            <div key={repo.id} className="px-6 py-4 flex items-center justify-between">
              <div>
                <a
                  href={`/repositories/${repo.id}`}
                  className="text-white font-medium hover:text-blue-400 transition-colors"
                >
                  {repo.full_name}
                </a>
                {repo.description && (
                  <p className="text-slate-400 text-sm mt-0.5">{repo.description}</p>
                )}
                <p className="text-slate-500 text-xs mt-1">
                  Last synced:{' '}
                  {repo.last_synced_at
                    ? new Date(repo.last_synced_at).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    repo.is_private
                      ? 'bg-slate-700 text-slate-300'
                      : 'bg-green-900/30 text-green-400'
                  }`}
                >
                  {repo.is_private ? 'Private' : 'Public'}
                </span>
                <button
                  onClick={() => handleSyncPRs(repo.id)}
                  className="text-slate-400 hover:text-white text-xs border border-slate-600 hover:border-slate-400 rounded px-2 py-1 transition-colors"
                >
                  Sync PRs
                </button>
                <a
                  href={`/repositories/${repo.id}`}
                  className="text-blue-400 hover:text-blue-300 text-sm transition-colors"
                >
                  View →
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
