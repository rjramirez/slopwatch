import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import { repositoriesApi, scoringApi } from '../lib/api';
import { isAuthenticated } from '../lib/auth';

interface DashboardStats {
  totalRepositories: number;
  totalPRs: number;
  avgScore: number | null;
  slopDetections: number;
}

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats>({
    totalRepositories: 0,
    totalPRs: 0,
    avgScore: null,
    slopDetections: 0,
  });
  const [recentRepos, setRecentRepos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      const [reposRes, dashRes] = await Promise.allSettled([
        repositoriesApi.list(),
        scoringApi.getDashboard(),
      ]);

      if (reposRes.status === 'fulfilled') {
        const repos = reposRes.value.data.data || [];
        setRecentRepos(repos.slice(0, 5));
        setStats((prev) => ({ ...prev, totalRepositories: repos.length }));
      }

      if (dashRes.status === 'fulfilled') {
        const dash = dashRes.value.data.data || {};
        setStats((prev) => ({
          ...prev,
          totalPRs: dash.totalPRs || 0,
          avgScore: dash.avgScore || null,
          slopDetections: dash.slopDetections || 0,
        }));
      }
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: 'Repositories', value: stats.totalRepositories, color: 'text-blue-400' },
    { label: 'Pull Requests', value: stats.totalPRs, color: 'text-purple-400' },
    {
      label: 'Avg Quality Score',
      value: stats.avgScore !== null ? `${stats.avgScore.toFixed(1)}` : '—',
      color: stats.avgScore !== null && stats.avgScore >= 70 ? 'text-green-400' : 'text-yellow-400',
    },
    { label: 'Slop Detections', value: stats.slopDetections, color: 'text-red-400' },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">Engineering quality overview</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statCards.map((card) => (
              <div key={card.label} className="bg-slate-800 rounded-xl border border-slate-700 p-6">
                <p className="text-slate-400 text-sm">{card.label}</p>
                <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
              </div>
            ))}
          </div>

          {/* Recent repositories */}
          <div className="bg-slate-800 rounded-xl border border-slate-700">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
              <h2 className="text-white font-semibold">Recent Repositories</h2>
              <a href="/repositories" className="text-blue-400 text-sm hover:underline">
                View all
              </a>
            </div>
            {recentRepos.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-slate-400 mb-4">No repositories tracked yet.</p>
                <a
                  href="/repositories"
                  className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm hover:bg-blue-700 transition-colors"
                >
                  Add Repository
                </a>
              </div>
            ) : (
              <ul>
                {recentRepos.map((repo, i) => (
                  <li
                    key={repo.id}
                    className={`px-6 py-4 flex items-center justify-between ${
                      i < recentRepos.length - 1 ? 'border-b border-slate-700' : ''
                    }`}
                  >
                    <div>
                      <a
                        href={`/repositories/${repo.id}`}
                        className="text-white font-medium hover:text-blue-400 transition-colors"
                      >
                        {repo.full_name}
                      </a>
                      {repo.description && (
                        <p className="text-slate-400 text-sm mt-0.5 truncate max-w-md">
                          {repo.description}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        repo.is_private
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-green-900/30 text-green-400'
                      }`}
                    >
                      {repo.is_private ? 'Private' : 'Public'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Layout>
  );
}
