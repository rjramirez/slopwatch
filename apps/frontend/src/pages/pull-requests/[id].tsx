import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { pullRequestsApi, scoringApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  const textColor =
    score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-slate-300 text-sm">{label}</span>
        <span className={`text-sm font-bold ${textColor}`}>{score.toFixed(1)}</span>
      </div>
      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export default function PullRequestDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [pr, setPR] = useState<any>(null);
  const [score, setScore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);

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
      const prRes = await pullRequestsApi.get(id as string);
      setPR(prRes.data.data);

      try {
        const scoreRes = await scoringApi.getScore(id as string);
        if (scoreRes.data.data) setScore(scoreRes.data.data);
      } catch {}
    } finally {
      setLoading(false);
    }
  }

  async function handleScore() {
    setScoring(true);
    try {
      const res = await scoringApi.score(id as string);
      setScore(res.data.data);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Scoring failed');
    } finally {
      setScoring(false);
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

  if (!pr) {
    return (
      <Layout>
        <p className="text-slate-400">Pull request not found.</p>
      </Layout>
    );
  }

  const riskLevelColors: Record<string, string> = {
    high: 'bg-red-900/30 text-red-400 border border-red-800',
    medium: 'bg-yellow-900/30 text-yellow-400 border border-yellow-800',
    low: 'bg-green-900/30 text-green-400 border border-green-800',
  };

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
          <a href="/repositories" className="hover:text-white transition-colors">
            Repositories
          </a>
          <span>/</span>
          <span className="text-white">PR #{pr.number}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{pr.title}</h1>
            <div className="flex items-center gap-3 mt-2">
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
              <span className="text-slate-400 text-sm">
                +{pr.additions} −{pr.deletions} across {pr.changed_files} files
              </span>
            </div>
          </div>
          <button
            onClick={handleScore}
            disabled={scoring}
            className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
          >
            {scoring ? 'Analyzing...' : score ? 'Re-analyze' : 'Analyze Quality'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* PR description */}
        <div className="lg:col-span-2 space-y-6">
          {pr.description && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-3">Description</h2>
              <p className="text-slate-300 text-sm whitespace-pre-wrap">{pr.description}</p>
            </div>
          )}

          {/* Slop detections */}
          {score?.slopDetections?.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-4">⚠️ Slop Detections</h2>
              <div className="space-y-3">
                {score.slopDetections.map((d: any, i: number) => (
                  <div
                    key={i}
                    className={`rounded-lg p-4 ${riskLevelColors[d.riskLevel] || riskLevelColors.low}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wide">
                        {d.riskLevel} risk
                      </span>
                      <span className="text-xs opacity-70">{d.issues?.type}</span>
                    </div>
                    <p className="text-sm">{d.issues?.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Score explanations */}
          {score?.explanations?.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-4">Recommendations</h2>
              <div className="space-y-4">
                {score.explanations.map((exp: any, i: number) => (
                  <div key={i} className="border-l-2 border-slate-600 pl-4">
                    <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                      {exp.category}
                    </p>
                    <p className="text-slate-300 text-sm">{exp.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Score sidebar */}
        <div className="space-y-4">
          {score ? (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-1">Quality Score</h2>
              <div
                className={`text-5xl font-bold mb-6 ${
                  score.overallScore >= 80
                    ? 'text-green-400'
                    : score.overallScore >= 60
                    ? 'text-yellow-400'
                    : 'text-red-400'
                }`}
              >
                {score.overallScore.toFixed(1)}
              </div>
              <div className="space-y-4">
                <ScoreBar label="Maintainability" score={score.maintainabilityScore} />
                <ScoreBar label="Review Quality" score={score.reviewQualityScore} />
                <ScoreBar label="Consistency" score={score.consistencyScore} />
                <ScoreBar label="Test Coverage" score={score.testCoverageScore} />
              </div>
            </div>
          ) : (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 text-center">
              <p className="text-slate-400 text-sm mb-3">No quality analysis yet.</p>
              <button
                onClick={handleScore}
                disabled={scoring}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm transition-colors disabled:opacity-50"
              >
                {scoring ? 'Analyzing...' : 'Run Analysis'}
              </button>
            </div>
          )}

          {/* PR stats */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h2 className="text-white font-semibold mb-4">Stats</h2>
            <dl className="space-y-3 text-sm">
              {[
                { label: 'Additions', value: `+${pr.additions}`, cls: 'text-green-400' },
                { label: 'Deletions', value: `-${pr.deletions}`, cls: 'text-red-400' },
                { label: 'Files changed', value: pr.changed_files, cls: 'text-white' },
                {
                  label: 'Created',
                  value: new Date(pr.created_at).toLocaleDateString(),
                  cls: 'text-white',
                },
                ...(pr.merged_at
                  ? [
                      {
                        label: 'Merged',
                        value: new Date(pr.merged_at).toLocaleDateString(),
                        cls: 'text-purple-400',
                      },
                    ]
                  : []),
              ].map((item) => (
                <div key={item.label} className="flex justify-between">
                  <dt className="text-slate-400">{item.label}</dt>
                  <dd className={item.cls}>{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </Layout>
  );
}
