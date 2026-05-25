import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { repositoriesApi, pullRequestsApi, scoringApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

type RiskLevel = 'high' | 'medium' | 'low';

const riskColors: Record<RiskLevel, string> = {
  high: 'bg-red-900/30 text-red-400 border-red-800',
  medium: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
  low: 'bg-green-900/30 text-green-400 border-green-800',
};

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400';
  return <span className={`font-bold ${color}`}>{score.toFixed(1)}</span>;
}

export default function RepositoryDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [repo, setRepo] = useState<any>(null);
  const [prs, setPRs] = useState<any[]>([]);
  const [scores, setScores] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    if (!id) return;
    fetchData();
  }, [id]);

  async function fetchData() {
    try {
      const [repoRes, prsRes] = await Promise.all([
        repositoriesApi.get(id as string),
        pullRequestsApi.list(id as string),
      ]);
      setRepo(repoRes.data.data);
      const prList = prsRes.data.data || [];
      setPRs(prList);

      // Fetch existing scores
      const scoreMap: Record<string, any> = {};
      await Promise.allSettled(
        prList.map(async (pr: any) => {
          try {
            const res = await scoringApi.getScore(pr.id);
            if (res.data.data) scoreMap[pr.id] = res.data.data;
          } catch {}
        })
      );
      setScores(scoreMap);
    } finally {
      setLoading(false);
    }
  }

  async function handleScore(prId: string) {
    setScoring(prId);
    try {
      const res = await scoringApi.score(prId);
      setScores((prev) => ({ ...prev, [prId]: res.data.data }));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Scoring failed');
    } finally {
      setScoring(null);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!repo) {
    return (
      <Layout>
        <p className="text-slate-400">Repository not found.</p>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
          <a href="/repositories" className="hover:text-white transition-colors">
            Repositories
          </a>
          <span>/</span>
          <span className="text-white">{repo.full_name}</span>
        </div>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{repo.full_name}</h1>
            {repo.description && <p className="text-slate-400 mt-1">{repo.description}</p>}
          </div>
          <a
            href={repo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-white text-sm border border-slate-600 rounded-lg px-3 py-1.5 transition-colors"
          >
            GitHub ↗
          </a>
        </div>
      </div>

      {/* PR table */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-white font-semibold">Pull Requests</h2>
          <span className="text-slate-400 text-sm">{prs.length} total</span>
        </div>

        {prs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-slate-400">No pull requests. Sync PRs from the repositories list.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-700">
            {prs.map((pr) => {
              const score = scores[pr.id];
              return (
                <div key={pr.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <a
                      href={`/pull-requests/${pr.id}`}
                      className="text-white font-medium hover:text-blue-400 transition-colors truncate block"
                    >
                      #{pr.number} {pr.title}
                    </a>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          pr.state === 'merged'
                            ? 'bg-purple-900/30 text-purple-400'
                            : pr.state === 'open'
                            ? 'bg-green-900/30 text-green-400'
                            : 'bg-slate-700 text-slate-400'
                        }`}
                      >
                        {pr.state}
                      </span>
                      <span className="text-slate-500 text-xs">
                        +{pr.additions} −{pr.deletions} · {pr.changed_files} files
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {score ? (
                      <div className="text-right">
                        <div className="text-sm text-slate-400">Score</div>
                        <ScoreBadge score={score.overallScore} />
                      </div>
                    ) : null}

                    <button
                      onClick={() => handleScore(pr.id)}
                      disabled={scoring === pr.id}
                      className="text-xs border border-slate-600 hover:border-blue-500 hover:text-blue-400 text-slate-400 rounded px-2 py-1 transition-colors disabled:opacity-50"
                    >
                      {scoring === pr.id ? 'Scoring...' : score ? 'Re-score' : 'Score'}
                    </button>

                    <a
                      href={`/pull-requests/${pr.id}`}
                      className="text-blue-400 hover:text-blue-300 text-sm transition-colors"
                    >
                      Details →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
