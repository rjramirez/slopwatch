import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { analyticsApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

export default function LeaderboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'developers' | 'repositories'>('developers');
  const [developers, setDevelopers] = useState<any[]>([]);
  const [repositories, setRepositories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    fetchData();
  }, [tab]);

  async function fetchData() {
    setLoading(true);
    try {
      if (tab === 'developers') {
        const res = await analyticsApi.getDeveloperLeaderboard(50);
        setDevelopers(res.data.data);
      } else {
        const res = await analyticsApi.getRepositoryLeaderboard(50);
        setRepositories(res.data.data);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
        <p className="text-slate-400 mt-1">Top performers and repositories</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-slate-700">
        {['developers', 'repositories'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t as any)}
            className={`px-4 py-2 font-medium transition-colors ${
              tab === t
                ? 'text-white border-b-2 border-blue-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t === 'developers' ? 'Developers' : 'Repositories'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tab === 'developers' ? (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Rank</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Developer</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Avg Score</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">PRs</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Reviews</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Slop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {developers.map((dev, i) => (
                  <tr key={dev.id} className="hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-400">#{i + 1}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        {dev.avatar_url && (
                          <img
                            src={dev.avatar_url}
                            alt={dev.github_login}
                            className="w-6 h-6 rounded-full"
                          />
                        )}
                        <span className="text-white font-medium">{dev.github_login}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={dev.avg_score >= 70 ? 'text-green-400' : 'text-yellow-400'}>
                        {dev.avg_score?.toFixed(1) || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">{dev.total_prs}</td>
                    <td className="px-6 py-4 text-sm text-white">{dev.total_reviews}</td>
                    <td className="px-6 py-4 text-sm text-red-400">{dev.slop_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Rank</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Repository</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Avg Score</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Health</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">PRs</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-white">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {repositories.map((repo, i) => (
                  <tr key={repo.id} className="hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-400">#{i + 1}</td>
                    <td className="px-6 py-4 text-sm">
                      <a href={`/repositories/${repo.id}`} className="text-white font-medium hover:text-blue-400">
                        {repo.full_name}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={repo.avg_score >= 70 ? 'text-green-400' : 'text-yellow-400'}>
                        {repo.avg_score?.toFixed(1) || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        repo.health_status === 'excellent' ? 'bg-green-900/30 text-green-400' :
                        repo.health_status === 'good' ? 'bg-blue-900/30 text-blue-400' :
                        repo.health_status === 'fair' ? 'bg-yellow-900/30 text-yellow-400' :
                        'bg-red-900/30 text-red-400'
                      }`}>
                        {repo.health_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">{repo.total_prs}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={repo.trend_direction === 'up' ? 'text-green-400' : 
                        repo.trend_direction === 'down' ? 'text-red-400' : 'text-slate-400'}>
                        {repo.trend_direction === 'up' ? '↑' : repo.trend_direction === 'down' ? '↓' : '→'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
