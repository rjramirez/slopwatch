import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { slopApi, repositoriesApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

export default function SlopDetectionPage() {
  const router = useRouter();
  const [repos, setRepos] = useState<any[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<string>('');
  const [summary, setSummary] = useState<any>(null);
  const [aiPatterns, setAiPatterns] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [violations, setViolations] = useState<any[]>([]);
  const [duplication, setDuplication] = useState<any[]>([]);
  const [tab, setTab] = useState<'summary' | 'ai' | 'issues' | 'violations' | 'duplication'>('summary');
  const [loading, setLoading] = useState(true);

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
      if (res.data.data?.length > 0) {
        setSelectedRepo(res.data.data[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (selectedRepo) {
      fetchSlopData();
    }
  }, [selectedRepo, tab]);

  async function fetchSlopData() {
    try {
      const [summaryRes, aiRes, issuesRes, violationsRes, dupRes] = await Promise.allSettled([
        slopApi.getRepositorySummary(selectedRepo),
        slopApi.getAIPatterns(selectedRepo),
        slopApi.getIssues(selectedRepo),
        slopApi.getViolations(selectedRepo),
        slopApi.getDuplication(selectedRepo),
      ]);

      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data.data);
      if (aiRes.status === 'fulfilled') setAiPatterns(aiRes.value.data.data);
      if (issuesRes.status === 'fulfilled') setIssues(issuesRes.value.data.data);
      if (violationsRes.status === 'fulfilled') setViolations(violationsRes.value.data.data);
      if (dupRes.status === 'fulfilled') setDuplication(dupRes.value.data.data);
    } catch (error) {
      console.error('Error fetching slop data:', error);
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

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Slop Detection</h1>
        <p className="text-slate-400 mt-1">AI-generated code and maintainability risk analysis</p>
      </div>

      {/* Repository selector */}
      <div className="mb-6">
        <label className="block text-slate-400 text-sm mb-2">Select Repository</label>
        <select
          value={selectedRepo}
          onChange={(e) => setSelectedRepo(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2 w-full focus:outline-none focus:border-blue-500"
        >
          {repos.map((repo) => (
            <option key={repo.id} value={repo.id}>
              {repo.full_name}
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-slate-700 overflow-x-auto">
        {['summary', 'ai', 'issues', 'violations', 'duplication'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t as any)}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              tab === t
                ? 'text-white border-b-2 border-blue-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t === 'summary' ? 'Summary' : t === 'ai' ? 'AI Patterns' : t === 'issues' ? 'Issues' : t === 'violations' ? 'Violations' : 'Duplication'}
          </button>
        ))}
      </div>

      {/* Summary Tab */}
      {tab === 'summary' && summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'AI Patterns', value: summary.prsWithAIPatterns, color: 'text-purple-400' },
            { label: 'Avg AI Score', value: summary.avgAIScore.toFixed(1), color: 'text-blue-400' },
            { label: 'Issues Found', value: summary.prsWithIssues, color: 'text-yellow-400' },
            { label: 'Violations', value: summary.prsWithViolations, color: 'text-red-400' },
            { label: 'Duplication', value: summary.prsWithDuplication, color: 'text-orange-400' },
          ].map((card) => (
            <div key={card.label} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
              <p className="text-slate-400 text-sm">{card.label}</p>
              <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* AI Patterns Tab */}
      {tab === 'ai' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {aiPatterns.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400">No AI patterns detected</div>
          ) : (
            <div className="divide-y divide-slate-700">
              {aiPatterns.map((pattern) => (
                <div key={pattern.id} className="px-6 py-4">
                  <div className="flex items-start justify-between mb-2">
                    <a href={`/pull-requests/${pattern.pull_request_id}`} className="text-white font-medium hover:text-blue-400">
                      #{pattern.number} {pattern.title}
                    </a>
                    <span className="text-purple-400 font-semibold">{pattern.ai_generated_probability}%</span>
                  </div>
                  <p className="text-slate-400 text-sm">
                    {pattern.unsafe_patterns?.length || 0} unsafe patterns detected
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Issues Tab */}
      {tab === 'issues' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {issues.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400">No maintainability issues found</div>
          ) : (
            <div className="divide-y divide-slate-700">
              {issues.map((issue) => (
                <div key={issue.id} className="px-6 py-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <a href={`/pull-requests/${issue.pull_request_id}`} className="text-white font-medium hover:text-blue-400">
                        #{issue.number} {issue.title}
                      </a>
                      <p className="text-slate-400 text-sm mt-1">{issue.file_path}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      issue.severity === 'high' ? 'bg-red-900/30 text-red-400' :
                      issue.severity === 'medium' ? 'bg-yellow-900/30 text-yellow-400' :
                      'bg-blue-900/30 text-blue-400'
                    }`}>
                      {issue.severity}
                    </span>
                  </div>
                  <p className="text-slate-300 text-sm">{issue.description}</p>
                  {issue.suggestion && (
                    <p className="text-slate-400 text-sm mt-2">💡 {issue.suggestion}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Violations Tab */}
      {tab === 'violations' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {violations.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400">No architecture violations detected</div>
          ) : (
            <div className="divide-y divide-slate-700">
              {violations.map((violation) => (
                <div key={violation.id} className="px-6 py-4">
                  <div className="flex items-start justify-between mb-2">
                    <a href={`/pull-requests/${violation.pull_request_id}`} className="text-white font-medium hover:text-blue-400">
                      #{violation.number} {violation.title}
                    </a>
                    <span className={`text-xs px-2 py-1 rounded ${
                      violation.severity === 'high' ? 'bg-red-900/30 text-red-400' :
                      'bg-yellow-900/30 text-yellow-400'
                    }`}>
                      {violation.severity}
                    </span>
                  </div>
                  <p className="text-slate-300 text-sm">{violation.description}</p>
                  <p className="text-slate-400 text-sm mt-2">Impact: {violation.impact}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Duplication Tab */}
      {tab === 'duplication' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {duplication.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400">No code duplication detected</div>
          ) : (
            <div className="divide-y divide-slate-700">
              {duplication.map((dup) => (
                <div key={dup.id} className="px-6 py-4">
                  <div className="flex items-start justify-between mb-2">
                    <a href={`/pull-requests/${dup.pull_request_id}`} className="text-white font-medium hover:text-blue-400">
                      #{dup.number} {dup.title}
                    </a>
                    <span className="text-orange-400 font-semibold">{dup.similarity_score}% match</span>
                  </div>
                  <div className="text-slate-400 text-sm space-y-1">
                    <p>📄 {dup.file_path_1}</p>
                    <p>📄 {dup.file_path_2}</p>
                    <p className="mt-2">{dup.lines_duplicated} lines duplicated</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
